from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers as s
from .models import *

class RegisterSerializer(s.ModelSerializer):
    password = s.CharField(write_only=True, validators=[validate_password])
    class Meta:
        model = User
        fields = ['username', 'email', 'password']
    def create(self, data):
        return User.objects.create_user(**data)

class UserSerializer(s.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'email', 'is_staff', 'is_active']
        read_only_fields = ['is_staff']

class CategorySerializer(s.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class FoodSerializer(s.ModelSerializer):
    category_name = s.CharField(source='category.name', read_only=True)
    class Meta:
        model = FoodItem
        fields = '__all__'

class TableSerializer(s.ModelSerializer):
    class Meta:
        model = RestaurantTable
        fields = '__all__'

class CartItemSerializer(s.ModelSerializer):
    name = s.CharField(source='food.name', read_only=True)
    price = s.DecimalField(source='food.price', max_digits=10, decimal_places=2, read_only=True)
    available = s.BooleanField(source='food.is_available', read_only=True)
    subtotal = s.SerializerMethodField()
    quantity = s.IntegerField(min_value=1, max_value=100, default=1)
    class Meta:
        model = CartItem
        fields = ['id', 'food', 'name', 'price', 'available', 'quantity', 'subtotal']
    def get_subtotal(self, i):
        return str(i.food.price * i.quantity)
    def validate_food(self, food):
        if not food.is_available:
            raise s.ValidationError('This food is unavailable.')
        return food

class OrderItemSerializer(s.ModelSerializer):
    subtotal = s.SerializerMethodField()
    class Meta:
        model = OrderItem
        fields = ['id', 'food_name', 'unit_price', 'quantity', 'subtotal']
    def get_subtotal(self, i):
        return str(i.unit_price * i.quantity)

class OrderSerializer(s.ModelSerializer):
    number = s.CharField(read_only=True)
    customer_name = s.CharField(source='customer.username', read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    payment_method = s.CharField(source='payment.method', read_only=True)
    payment_status = s.CharField(source='payment.status', read_only=True)
    class Meta:
        model = Order
        fields = ['id', 'number', 'customer_name', 'items', 'total', 'status', 'created_at',
                  'payment_method', 'payment_status']
