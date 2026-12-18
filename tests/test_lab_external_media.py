"""Run: python3 -m unittest discover -s tests -p test_lab_external_media.py."""
import hashlib
import importlib.util
from email.message import Message
from io import BytesIO
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.error import URLError

spec = importlib.util.spec_from_file_location(
    'build_lab_pages', Path(__file__).resolve().parents[1] / 'ops/pages-release/build-lab-pages.py',
)
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)
KEY = next(k for k in guard.REVIEWED_EXTERNAL_MEDIA if b'brasinha-shiny-idle' in k[1])
GOTALUME = next(k for k in guard.REVIEWED_EXTERNAL_MEDIA if b'gotalume-shiny-idle' in k[1])
SCOPE, URL = KEY
DECLARATION, SIZE, DIGEST = guard.REVIEWED_EXTERNAL_MEDIA[KEY]
LINE = b'+' + DECLARATION + b"'" + URL + b"';"


class Response(BytesIO):
    status = 200

    def __init__(self, contents=b'alpha', url=URL, typ='video/webm', origin=guard.PAGES_ORIGIN):
        super().__init__(contents)
        self.url = url.decode()
        self.headers = Message()
        self.headers['Content-Type'] = typ
        self.headers['Access-Control-Allow-Origin'] = origin

    def geturl(self):
        return self.url


class TestExternalMedia(unittest.TestCase):
    def test_only_one_literal_reviewed_in_expected_file(self):
        reviewed = set()
        guard.approved_external_media(SCOPE, b'diff --git a b\n' + LINE, reviewed)
        self.assertEqual(reviewed, {KEY})
        self.assertEqual(SIZE, 5983735)
        self.assertEqual(DIGEST, '433e67dbfa43376475325025ff1c71e76341af3cc35095d6fe0703e44d49c138')

    def test_gotalume_shiny_is_a_second_pinned_object(self):
        self.assertEqual(len(guard.REVIEWED_EXTERNAL_MEDIA), 9)
        scope, url = GOTALUME
        declaration, size, digest = guard.REVIEWED_EXTERNAL_MEDIA[GOTALUME]
        self.assertEqual(scope, SCOPE)
        self.assertEqual(declaration, b'export const IDLE_SHINY_GOTALUME_R2 = ')
        self.assertEqual((size, digest), (822787, '3633a1278d356d3d13ce5f31faccf6fe483bded24788dc2c2ea1f01a068c5093'))
        reviewed = set()
        guard.approved_external_media(scope, b'+' + declaration + b"'" + url + b"';", reviewed)
        self.assertEqual(reviewed, {GOTALUME})

    def test_no_reference_needs_no_network(self):
        reviewed = set()
        guard.approved_external_media(SCOPE, b'+export const other = 1;\n-' + LINE[1:], reviewed)
        self.assertFalse(reviewed)

    def test_blocks_moved_unrelated_changed_or_duplicate_reference(self):
        cases = [
            ('confusion/web/teste-quarteirao/other.js', LINE),
            (SCOPE, LINE.replace(b'brasinha-shiny-idle', b'roxinho-idle')),
            (SCOPE, LINE.replace(b'r2.dev', b'example.com')),
            (SCOPE, LINE.replace(b'.webm', b'.webm?other=1')),
            (SCOPE, LINE.replace(b'.webm', b'.webm#other')),
            (SCOPE, LINE.replace(b'IDLE_SHINY', b'UNKNOWN')),
            (SCOPE, LINE + b'\n' + LINE),
            (SCOPE, LINE + b"\n+const unreviewed = 'https://else.example/other.webm';"),
        ]
        for source, diff in cases:
            with self.subTest(source=source, diff=diff):
                with self.assertRaisesRegex(SystemExit, 'requires review'):
                    guard.approved_external_media(source, diff, set())

    def test_only_exact_response_bytes_pass(self):
        entry = (DECLARATION, 5, hashlib.sha256(b'alpha').hexdigest())
        with patch.dict(guard.REVIEWED_EXTERNAL_MEDIA, {KEY: entry}):
            with patch.object(guard, 'build_opener') as opener:
                opener.return_value.open.return_value = Response()
                guard.verify_reviewed_media(*KEY)
                request = opener.return_value.open.call_args.args[0]
                self.assertEqual(request.full_url, URL.decode())
                self.assertEqual(request.get_header('Origin'), guard.PAGES_ORIGIN)
                self.assertEqual(request.get_header('User-agent'), guard.RELEASE_CHECK_UA)
                self.assertNotIn('urllib', request.get_header('User-agent').lower())
                self.assertEqual(opener.return_value.open.call_args.kwargs['timeout'], 10)
                self.assertIsNone(opener.call_args.args[0].redirect_request(None, None, 302, None, None, 'https://else.example/'))
            for content in (b'alphb', b'alph', b'alpha-extra'):
                with self.subTest(content=content), patch.object(guard, 'build_opener') as opener:
                    opener.return_value.open.return_value = Response(content)
                    with self.assertRaisesRegex(SystemExit, 'bytes changed'):
                        guard.verify_reviewed_media(*KEY)

    def test_rejects_changed_cors_content_type_and_redirect(self):
        for response in (Response(typ='text/html'), Response(origin='https://else.example'),
                         Response(url=b'https://else.example/redirect.webm')):
            with patch.object(guard, 'build_opener') as opener:
                opener.return_value.open.return_value = response
                with self.assertRaisesRegex(SystemExit, 'changed'):
                    guard.verify_reviewed_media(*KEY)

    def test_network_error_stops_publication(self):
        with patch.object(guard, 'build_opener') as opener:
            opener.return_value.open.side_effect = URLError('missing')
            with self.assertRaisesRegex(SystemExit, 'unavailable'):
                guard.verify_reviewed_media(*KEY)


if __name__ == '__main__':
    unittest.main()


class BrasinhaShinyArteTest(unittest.TestCase):
    def test_recorte_png_is_a_third_pinned_object(self):
        key = next(k for k in guard.REVIEWED_EXTERNAL_MEDIA if k[1].endswith(b'.png'))
        declaration, size, digest = guard.REVIEWED_EXTERNAL_MEDIA[key]
        self.assertEqual(key[0], SCOPE)
        self.assertEqual(declaration, b'export const ARTE_SHINY_BRASINHA_R2 = ')
        self.assertEqual((size, digest), (1180176, 'ab1a9d4e7e04d7ab4394d6024f45ef832ac9673a3bd1762b762e9248a3c3734e'))
        reviewed = set()
        guard.approved_external_media(key[0], b'+' + declaration + b"'" + key[1] + b"';", reviewed)
        self.assertEqual(reviewed, {key})


class TestEscudosR2(unittest.TestCase):
    ESCOPO = 'confusion/web/teste-quarteirao/regiao1-vfx-escudos.js'

    def test_seis_escudos_fixados_e_declarados_no_modulo(self):
        fonte = (Path(__file__).resolve().parents[1] / self.ESCOPO).read_bytes()
        chaves = [k for k in guard.REVIEWED_EXTERNAL_MEDIA if k[0] == self.ESCOPO]
        self.assertEqual(len(chaves), 6)
        for escopo, url in chaves:
            declaracao, tamanho, digest = guard.REVIEWED_EXTERNAL_MEDIA[escopo, url]
            linha = declaracao + b"'" + url + b"';"
            self.assertIn(linha, fonte.splitlines())
            self.assertTrue(url.endswith(b'.webm') and tamanho > 100000 and len(digest) == 64)
            reviewed = set()
            guard.approved_external_media(escopo, b'+' + linha, reviewed)
            self.assertEqual(reviewed, {(escopo, url)})

