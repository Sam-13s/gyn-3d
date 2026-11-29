from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health),
    path('study/progress/', views.study_progress),
    path('study/activity/', views.record_study_activity),
    path('modules/', views.ModuleList.as_view()),
    path('modules/<slug:slug>/', views.ModuleDetail.as_view()),
    path('quiz/questions/', views.QuizList.as_view()),
    path('quiz/submit/', views.submit_quiz),
    path('quiz/submit/anatomy/', views.submit_anatomy_quiz),
    path('quiz/attempts/', views.AttemptList.as_view()),
]
