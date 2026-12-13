from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db import models

def price_field(**kw):
    return models.DecimalField(max_digits=10, decimal_places=2, **kw)

class Category(models.Model):
    name = models.CharField(max_length=80, unique=True)

class FoodItem(models.Model):
    name = models.CharField(max_length=120)
    description = models.TextField()
    image = models.ImageField(upload_to='foods/', blank=True, null=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='foods')
    price = price_field(validators=[MinValueValidator(1)])
    is_available = models.BooleanField(default=True)

class RestaurantTable(models.Model):
    number = models.PositiveIntegerField(unique=True)
    capacity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    status = models.CharField(max_length=10, default='Available',
        choices=[(s, s) for s in ('Available', 'Reserved', 'Occupied')])

class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)

class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    food = models.ForeignKey(FoodItem, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    class Meta:
        unique_together = ('cart', 'food')

class Order(models.Model):
    STATUSES = ('Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled')
    customer = models.ForeignKey(User, on_delete=models.PROTECT, related_name='orders')
    status = models.CharField(max_length=10, default='Pending', choices=[(s, s) for s in STATUSES])
    total = price_field(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def number(self):
        return f'ORD-{self.pk:05d}'

class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    food = models.ForeignKey(FoodItem, on_delete=models.SET_NULL, null=True)
    food_name = models.CharField(max_length=120)
    unit_price = price_field()
    quantity = models.PositiveIntegerField()

class Payment(models.Model):
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='payment')
    method = models.CharField(max_length=20, choices=[(m, m) for m in ('Cash', 'Card', 'Mobile Banking')])
    status = models.CharField(max_length=10, default='Pending', choices=[(s, s) for s in ('Pending', 'Paid')])
