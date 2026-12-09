from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Third Space: scraped data review"
admin.site.site_title = "Third Space admin"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include("events.urls")),
]
