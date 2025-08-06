const { createHandler } = require('@app-core/server');
const parseReqlineService = require('../../services/reqline/parse-reqline');

module.exports = createHandler({
  path: '/',
  method: 'post',
  async handler(rc, helpers) {
    const { reqline } = rc.body;

    const response = await parseReqlineService({ reqline });

    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data: response,
    };
  },
});
