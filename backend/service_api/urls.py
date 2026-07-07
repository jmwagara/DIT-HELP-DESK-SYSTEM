from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from service.views import CalendarEventViewSet
from rest_framework.routers import DefaultRouter
from django.http import HttpResponse

def home(request):
    return HttpResponse("Welcome to DIT Help Desk System!")

router = DefaultRouter()
router.register(r'calendar/events', CalendarEventViewSet, basename='calendar-events')

urlpatterns = [
    path('', home, name='home'),  # <-- Add this line
    path('admin/', admin.site.urls),
    path('auth/', include('djoser.urls.jwt')),
    path('accounts/', include('myusers.urls')),
    path('service/', include('service.urls')),
    path('api/service/', include('service.urls')),
    path('api/user/', include('myusers.urls')),
    path('auth/', include('djoser.urls')),
    path('api/', include(router.urls)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
   