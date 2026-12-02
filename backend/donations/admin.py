from django.contrib import admin
from .models import Donation, DonationRequest, FoodCategory

admin.site.register(FoodCategory)
admin.site.register(Donation)
admin.site.register(DonationRequest)
