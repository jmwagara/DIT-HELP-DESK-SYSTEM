from django.contrib.auth.models import Group
from django.core.cache import cache
from django.db.models import Q


def is_admin(user):
    user_is_admin = user.groups.filter(Q(name = 'admin'))
    return user_is_admin