const validator = require('@app-core/validator');
const httpRequest = require('@app-core/http-request');
const { parseReqlineStatement } = require('../utils/parse-reqline-statement');

const parsedSpec = validator.parse(`root{
  reqline is a required string
}`);

async function parseReqlineService(serviceData) {
  try {
    const data = validator.validate(serviceData, parsedSpec);
    const reqlineStatement = data.reqline.trim();

    const parsedRequest = parseReqlineStatement(reqlineStatement);

    const requestStart = Date.now();
    let response;

    try {
      if (parsedRequest.method === 'GET') {
        response = await httpRequest.get(parsedRequest.full_url, {
          headers: parsedRequest.headers,
        });
      } else if (parsedRequest.method === 'POST') {
        response = await httpRequest.post(parsedRequest.full_url, parsedRequest.body, {
          headers: parsedRequest.headers,
        });
      }
    } catch (httpError) {
      response = {
        status: httpError.response?.status || 500,
        data: httpError.response?.data || { error: 'Request failed' },
      };
    }

    const requestStop = Date.now();
    const duration = requestStop - requestStart;

    return {
      request: {
        query: parsedRequest.query,
        body: parsedRequest.body,
        headers: parsedRequest.headers,
        full_url: parsedRequest.full_url,
      },
      response: {
        http_status: response.statusCode,
        duration,
        request_start_timestamp: requestStart,
        request_stop_timestamp: requestStop,
        response_data: response.data,
      },
    };
  } catch (error) {
    return {
      error: true,
      message: error.message,
    };
  }
}

module.exports = parseReqlineService;
