"""Smoke test a disposable HomeFeast demo with the documented accounts."""
import json
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen

base = sys.argv[1].rstrip('/') + '/backend'

def call(path, status, data=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = Request(base + path, json.dumps(data).encode() if data else None, headers)
    try:
        response = urlopen(req, timeout=15)
    except HTTPError as error:
        response = error
    with response:
        print(path, response.status)
        assert response.status == status
        if status == 200:
            return json.load(response)

with urlopen(base.removesuffix('/backend') + '/js/validation.js', timeout=10) as response:
    assert b'fieldError' in response.read()

call('/database/homefeast.sql', 403)
call('/pantry', 401)
call('/auth/login', 400, dict(email='bad', password='wrong'))
for role, email, password in [('admin', 'admin@homefeast.com', 'Admin123!'),
                              ('user', 'john@example.com', 'User123!')]:
    login = call('/auth/login', 200, dict(email=email, password=password))
    assert login['user']['role'] == role
    token = login['token']
    call('/pantry', 200, token=token)
call('/recipes', 400, dict(title='Demo', instructions='Mix', prep_time=1441), token)
call('/recipes', 400, dict(title='Demo', instructions='Mix', image_url='https://'), token)
call('/categories', 403, dict(name='Unauthorized'), token)
for quantity in [-1, 0.001, 100000000]:
    call('/pantry', 400, dict(ingredient_name='Invalid test', quantity=quantity), token)
if '--external' in sys.argv:
    assert call('/external/meals/search?q=chicken', 200, token=token)
