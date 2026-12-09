from django.urls import path

from . import views

urlpatterns = [
    path("events/", views.EventListView.as_view(), name="event-list"),
    path("events/summary/", views.SummaryView.as_view(), name="event-summary"),
    path("events/<int:pk>/", views.EventDetailView.as_view(), name="event-detail"),
    path("categories/", views.CategoryListView.as_view(), name="category-list"),
    path("venues/", views.VenueListView.as_view(), name="venue-list"),
    path("meta/", views.MetaView.as_view(), name="meta"),
    path("geocode/search/", views.GeocodeSearchView.as_view(), name="geocode-search"),
    path("geocode/reverse/", views.ReverseGeocodeView.as_view(), name="geocode-reverse"),
    path("auth/demo/", views.DemoSignInView.as_view(), name="demo-sign-in"),
    path("me/saved/", views.SavedEventsView.as_view(), name="saved-list"),
    path("me/saved/<int:pk>/", views.SavedEventDetailView.as_view(), name="saved-detail"),
]
