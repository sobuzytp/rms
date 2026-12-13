from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import generics, mixins, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import *
from rest_framework.response import Response
from .models import *
from .serializers import *

class Register(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

class Me(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch']
    def get_serializer(self, *a, **kw):
        ser = super().get_serializer(*a, **kw)
        ser.fields['is_active'].read_only = True
        return ser
    def get_object(self):
        return self.request.user

class AdminWrite(viewsets.ModelViewSet):
    def get_permissions(self):
        return [AllowAny() if self.action in ('list', 'retrieve') else IsAdminUser()]

class Categories(AdminWrite):
    queryset = Category.objects.order_by('name')
    serializer_class = CategorySerializer

class Foods(AdminWrite):
    serializer_class = FoodSerializer
    def get_queryset(self):
        qs = FoodItem.objects.select_related('category').order_by('name')
        return qs if self.request.user.is_staff else qs.filter(is_available=True)

class Tables(AdminWrite):
    queryset = RestaurantTable.objects.order_by('number')
    serializer_class = TableSerializer

class Customers(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = User.objects.filter(is_staff=False).order_by('username')
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]

class CartItems(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user).select_related('food').order_by('id')
    def create(self, request):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item, new = CartItem.objects.get_or_create(cart=cart, food=ser.validated_data['food'],
            defaults={'quantity': ser.validated_data['quantity']})
        if not new:
            item.quantity = min(item.quantity + ser.validated_data['quantity'], 100)
            item.save()
        return Response(self.get_serializer(item).data, status=201)

class Orders(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        qs = Order.objects.select_related('customer', 'payment').prefetch_related('items').order_by('-id')
        return qs if self.request.user.is_staff else qs.filter(customer=self.request.user)

    @transaction.atomic
    def create(self, request):
        if request.user.is_staff:
            raise ValidationError({'detail': 'Only customers can place orders.'})
        method = request.data.get('payment_method')
        if method not in ('Cash', 'Card', 'Mobile Banking'):
            raise ValidationError({'payment_method': 'Choose a valid payment method.'})
        items = list(CartItem.objects.filter(cart__user=request.user).select_related('food'))
        if not items:
            raise ValidationError({'detail': 'Your cart is empty.'})
        bad = [i.food.name for i in items if not i.food.is_available]
        if bad:
            raise ValidationError({'detail': f'Unavailable: {", ".join(bad)}'})
        order = Order.objects.create(customer=request.user, total=sum(i.food.price * i.quantity for i in items))
        OrderItem.objects.bulk_create([OrderItem(order=order, food=i.food, food_name=i.food.name,
            unit_price=i.food.price, quantity=i.quantity) for i in items])
        Payment.objects.create(order=order, method=method)
        CartItem.objects.filter(pk__in=[i.pk for i in items]).delete()
        return Response(self.get_serializer(order).data, status=201)

    @action(detail=True, methods=['patch'], permission_classes=[IsAdminUser])
    def status(self, request, pk=None):
        order = self.get_object()
        value = request.data.get('status')
        if value not in Order.STATUSES:
            raise ValidationError({'status': 'Invalid status.'})
        order.status = value
        order.save(update_fields=['status'])
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=['patch'], permission_classes=[IsAdminUser])
    def payment(self, request, pk=None):
        order = self.get_object()
        value = request.data.get('status')
        if value not in ('Pending', 'Paid'):
            raise ValidationError({'status': 'Invalid payment status.'})
        order.payment.status = value
        order.payment.save()
        return Response(self.get_serializer(order).data)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def dashboard(request):
    sales = Order.objects.filter(status='Completed')
    recent = Order.objects.select_related('customer', 'payment').order_by('-id')[:5]
    return Response({
        'food_items': FoodItem.objects.count(),
        'categories': Category.objects.count(),
        'customers': User.objects.filter(is_staff=False).count(),
        'total_orders': Order.objects.count(),
        'todays_orders': Order.objects.filter(created_at__date=timezone.localdate()).count(),
        'total_sales': sales.aggregate(t=Sum('total'))['t'] or 0,
        'sales_by_day': list(sales.annotate(date=TruncDate('created_at')).values('date')
                             .annotate(total=Sum('total')).order_by('-date')),
        'recent_orders': OrderSerializer(recent, many=True).data,
    })
