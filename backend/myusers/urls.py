from django.urls import path

from .views import Login, get_users_by_role, user_detail, update_user_role, admin_create_user, activate_user, get_current_user


urlpatterns = [
	path('login/', Login.as_view(), name='login'),
	path('users-by-role/', get_users_by_role, name='users-by-role'),
	path('users/<int:user_id>/', user_detail, name='user-detail'),
	path('admin-create-user/', admin_create_user, name='admin-create-user'),
	path('update-user-role/<int:user_id>/', update_user_role, name='update-user-role'),
	path('users/activation/', activate_user, name='activate-user'),
	path('me/', get_current_user, name='current-user'),
]