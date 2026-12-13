from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView
from core import views as v

r = DefaultRouter()
for prefix, view in [('categories', v.Categories), ('foods', v.Foods), ('tables', v.Tables),
                     ('customers', v.Customers), ('cart', v.CartItems), ('orders', v.Orders)]:
    r.register(prefix, view, basename=prefix)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/register/', v.Register.as_view()),
    path('api/login/', TokenObtainPairView.as_view()),
    path('api/me/', v.Me.as_view()),
    path('api/dashboard/', v.dashboard),
    path('api/', include(r.urls)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
