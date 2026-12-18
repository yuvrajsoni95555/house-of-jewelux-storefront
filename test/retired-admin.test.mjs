import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/handler.js';

test('retired owner endpoints are unavailable on the deployed storefront', async () => {
  for (const route of ['login','logout','admin/content','admin/upload','admin/images']) {
    for (const method of ['GET','POST','PUT']) {
      const res = { end() {} };
      await handler({url:'/api/handler?route='+route, method}, res);
      assert.equal(res.statusCode,404);
    }
  }
});
