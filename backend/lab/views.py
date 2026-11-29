from random import sample
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import LearningModule, QuizQuestion, QuizAttempt, StudyProgress
from .serializers import LearningModuleSerializer, QuizQuestionSerializer, QuizAttemptSerializer
from .assignment_bank import OBJECTIVE_QUESTIONS, THEORY_QUESTIONS, WHO_ANC, WHO_MATERNAL, ACOG_LABOUR, ACOG_FETUS, NHS_CYCLE, WHO_PNC

STUDY_MODULES = {
    'female-reproductive-anatomy': 'Female Reproductive Anatomy',
    'menstrual-cycle': 'Menstrual Cycle',
    'pregnancy-development': 'Pregnancy & Fetal Development',
    'antenatal-care': 'Antenatal Care',
    'stages-of-labour': 'Stages of Labour',
    'normal-assisted-delivery': 'Normal & Assisted Delivery',
    'gynecological-conditions': 'Gynecological Conditions',
    'family-planning': 'Family Planning & Reproductive Health',
}

def serialize_study_progress(entry):
    return {
        'module_key': entry.module_key,
        'module_title': STUDY_MODULES[entry.module_key],
        'seconds_studied': entry.seconds_studied,
        'visit_count': entry.visit_count,
        'last_activity': entry.last_activity,
    }

@api_view(['GET'])
@permission_classes([AllowAny])
def study_progress(request):
    return Response({
        'modules': [],
        'totals': {'seconds_studied': 0, 'modules_started': 0, 'quiz_attempts': 0},
        'quiz': {
            'attempt_count': 0,
            'best_percentage': None,
            'latest': None,
        },
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def record_study_activity(request):
    module_key = request.data.get('module_key')
    if not isinstance(module_key, str) or module_key not in STUDY_MODULES:
        return Response({'module_key': 'Choose a valid learning module.'}, status=status.HTTP_400_BAD_REQUEST)
    return Response({
        'module_key': module_key,
        'module_title': STUDY_MODULES[module_key],
        'seconds_studied': 0,
        'visit_count': 0,
        'last_activity': timezone.now(),
    })

class ModuleList(generics.ListAPIView):
    serializer_class = LearningModuleSerializer
    queryset = LearningModule.objects.filter(is_published=True).order_by('order')
    permission_classes = [AllowAny]
class ModuleDetail(generics.RetrieveAPIView):
    serializer_class = LearningModuleSerializer
    queryset = LearningModule.objects.filter(is_published=True)
    lookup_field = 'slug'
    permission_classes = [AllowAny]
class QuizList(generics.ListAPIView):
    serializer_class = QuizQuestionSerializer
    queryset = QuizQuestion.objects.exclude(source_url='').order_by('id')
    permission_classes = [AllowAny]
    def list(self, request, *args, **kwargs):
        pool = list(self.get_queryset())
        if len(pool) < 30:
            return Response({'detail': 'The assignment question bank is not ready. Run the seed_lab management command.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        selected = sample(pool, 30)
        return Response({
            'objective': self.get_serializer(selected, many=True).data,
            'theory': [{'id': index + 1, 'question': question} for index, question in enumerate(THEORY_QUESTIONS)],
            'references': [
                {'title': 'WHO antenatal care recommendations', 'url': WHO_ANC},
                {'title': 'WHO maternal health recommendations', 'url': WHO_MATERNAL},
                {'title': 'WHO pregnancy, childbirth and postnatal care', 'url': WHO_PNC},
                {'title': 'ACOG labor guidance', 'url': ACOG_LABOUR},
                {'title': 'ACOG fetal growth information', 'url': ACOG_FETUS},
                {'title': 'NHS menstrual cycle and fertility', 'url': NHS_CYCLE},
            ],
        })
class AttemptList(generics.ListAPIView):
    serializer_class = QuizAttemptSerializer
    permission_classes = [AllowAny]
    def get_queryset(self):
        return QuizAttempt.objects.none()

@api_view(['GET'])
@permission_classes([AllowAny])
def health(request):
    return Response({'status':'ok','service':'OB-GYN 3D Virtual Lab API','version':'1.0.0'})

@api_view(['POST'])
@permission_classes([AllowAny])
def submit_quiz(request):
    answers = request.data.get('objective_answers', request.data.get('answers', {}))
    theory_answers = request.data.get('theory_answers', [])
    if not isinstance(answers, dict) or not isinstance(theory_answers, list) or len(theory_answers) != len(THEORY_QUESTIONS) or any(not isinstance(answer, str) or not answer.strip() for answer in theory_answers):
        return Response({'answers': 'Submit all 30 objective responses and all 10 written responses.'}, status=status.HTTP_400_BAD_REQUEST)
    student_name = 'GNM Student'
    question_ids = list(answers.keys())
    questions_by_id = {str(question.id): question for question in QuizQuestion.objects.filter(id__in=question_ids)}
    if len(answers) != 30 or set(questions_by_id) != set(question_ids):
        return Response({'answers': 'Answer all 30 questions from the current assignment.'}, status=status.HTTP_400_BAD_REQUEST)
    correct = 0
    results = []
    for question_id, selected in answers.items():
        question = questions_by_id[question_id]
        if isinstance(selected, bool) or not isinstance(selected, int) or not 0 <= selected < len(question.options):
            return Response({'answers': f'Choose a listed option for question {len(results) + 1}.'}, status=status.HTTP_400_BAD_REQUEST)
        is_correct = selected == question.correct_index
        correct += int(is_correct)
        results.append({'question_id':question.id,'selected':selected,'correct_index':question.correct_index,'is_correct':is_correct,'explanation':question.explanation,'source_url':question.source_url})
    saved_answers = {'objective': answers, 'theory': [answer.strip() for answer in theory_answers]}
    attempt = QuizAttempt.objects.create(user=None, student_name=student_name, score=correct, total=30, answers=saved_answers)
    return Response({'attempt_id':attempt.id,'score':correct,'total':30,'percentage':round(correct/30*100),'results':results,'theory_saved':True}, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([AllowAny])
def submit_anatomy_quiz(request):
    questions = [
        {'question': 'Where does implantation normally occur?', 'options': ['Ovary', 'Endometrium', 'Vagina', 'Cervix'], 'correct_index': 1, 'explanation': 'Implantation normally occurs in the endometrium, the inner lining of the uterus.'},
        {'question': 'Where does fertilisation commonly occur?', 'options': ['Ampulla of fallopian tube', 'Cervix', 'Vagina', 'Uterine fundus'], 'correct_index': 0, 'explanation': 'Fertilisation commonly occurs in the ampulla of the fallopian tube.'},
        {'question': 'Which organ produces ova and reproductive hormones?', 'options': ['Uterus', 'Cervix', 'Ovary', 'Vagina'], 'correct_index': 2, 'explanation': 'The ovaries produce oocytes and hormones including oestrogen and progesterone.'},
    ]
    answers = request.data.get('answers')
    if not isinstance(answers, list) or len(answers) != len(questions):
        return Response({'answers': 'Answer every anatomy question before submitting.'}, status=status.HTTP_400_BAD_REQUEST)
    results = []
    for index, (selected, question) in enumerate(zip(answers, questions)):
        if isinstance(selected, bool) or not isinstance(selected, int) or not 0 <= selected < len(question['options']):
            return Response({'answers': f'Choose a listed option for question {index + 1}.'}, status=status.HTTP_400_BAD_REQUEST)
        is_correct = selected == question['correct_index']
        results.append({'selected': selected, 'correct_index': question['correct_index'], 'is_correct': is_correct, 'explanation': question['explanation']})
    score = sum(result['is_correct'] for result in results)
    attempt = QuizAttempt.objects.create(user=None, student_name='GNM Student', score=score, total=len(questions), answers={str(index): answer for index, answer in enumerate(answers)})
    return Response({'attempt_id': attempt.id, 'score': score, 'total': len(questions), 'percentage': round(score / len(questions) * 100), 'results': results}, status=status.HTTP_201_CREATED)
