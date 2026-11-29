from django.test import TestCase


class OpenAccessTests(TestCase):
    def test_anatomy_quiz_is_public(self):
        response = self.client.post(
            '/api/quiz/submit/anatomy/',
            data={'answers': [1, 0, 2]},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)
