from rest_framework import serializers
from .models import LearningModule, QuizQuestion, QuizAttempt
class LearningModuleSerializer(serializers.ModelSerializer):
    class Meta: model = LearningModule; fields = ['id','slug','title','category','description','icon','model_key','topics','order']
class QuizQuestionSerializer(serializers.ModelSerializer):
    class Meta: model = QuizQuestion; fields = ['id','module','question','options','explanation','source_url']
class QuizAttemptSerializer(serializers.ModelSerializer):
    class Meta: model = QuizAttempt; fields = ['id','student_name','score','total','answers','created_at']; read_only_fields = fields

