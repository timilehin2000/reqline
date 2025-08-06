const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { ReqlineMessages } = require('@app-core/messages');

function parseHttpSection(segment, parsedRequest) {
  if (segment.includes('  ')) {
    throwAppError(ReqlineMessages.MULTIPLE_SPACES, ERROR_CODE.INVLDREQ);
  }

  const parts = segment.split(' ');

  if (parts.length !== 2) {
    throwAppError(ReqlineMessages.INVALID_HEADER_FORMAT, ERROR_CODE.INVLDREQ);
  }

  const [keyword, method] = parts;

  if (keyword !== 'HTTP') {
    if (keyword.toLowerCase() === 'http') {
      throwAppError(ReqlineMessages.KEYWORDS_UPPERCASE, ERROR_CODE.INVLDREQ);
    }
    throwAppError(ReqlineMessages.MISSING_HTTP_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  if (!method) {
    throwAppError(ReqlineMessages.MISSING_HTTP_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  if (method !== method.toUpperCase()) {
    throwAppError(ReqlineMessages.HTTP_METHOD_UPPERCASE, ERROR_CODE.INVLDREQ);
  }

  if (method !== 'GET' && method !== 'POST') {
    throwAppError(ReqlineMessages.INVALID_HTTP_METHOD, ERROR_CODE.INVLDREQ);
  }

  // eslint-disable-next-line no-param-reassign
  parsedRequest.method = method;
}

function parseUrlSection(segment, parsedRequest) {
  if (segment.includes('  ')) {
    throwAppError(ReqlineMessages.MULTIPLE_SPACES, ERROR_CODE.INVLDREQ);
  }

  const parts = segment.split(' ');

  if (parts.length !== 2) {
    throwAppError(ReqlineMessages.INVALID_URL_SECTION_FORMAT, ERROR_CODE.INVLDREQ);
  }

  const [keyword, url] = parts;

  if (keyword !== 'URL') {
    if (keyword.toLowerCase() === 'url') {
      throwAppError(ReqlineMessages.KEYWORDS_UPPERCASE, ERROR_CODE.INVLDREQ);
    }
    throwAppError(ReqlineMessages.MISSING_URL_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  if (!url) {
    throwAppError(ReqlineMessages.MISSING_URL_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  // eslint-disable-next-line no-param-reassign
  parsedRequest.url = url;
}

function parseAdditionalSection(segment, parsedRequest) {
  if (segment.includes('  ')) {
    throwAppError(ReqlineMessages.MULTIPLE_SPACES, ERROR_CODE.INVLDREQ);
  }

  const spaceIndex = segment.indexOf(' ');
  if (spaceIndex === -1) {
    throwAppError(ReqlineMessages.MISSING_SPACE_AFTER_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  const keyword = segment.substring(0, spaceIndex);
  const value = segment.substring(spaceIndex + 1);

  if (keyword !== keyword.toUpperCase()) {
    throwAppError(ReqlineMessages.KEYWORDS_UPPERCASE, ERROR_CODE.INVLDREQ);
  }

  if (!value) {
    throw new Error(`Missing value for ${keyword} section`);
  }

  switch (keyword) {
    case 'HEADERS':
      try {
        // eslint-disable-next-line no-param-reassign
        parsedRequest.headers = JSON.parse(value);
      } catch (error) {
        throwAppError(ReqlineMessages.INVALID_JSON_HEADERS, ERROR_CODE.INVLDREQ);
      }
      break;
    case 'QUERY':
      try {
        // eslint-disable-next-line no-param-reassign
        parsedRequest.query = JSON.parse(value);
      } catch (error) {
        throwAppError(ReqlineMessages.INVALID_JSON_QUERY, ERROR_CODE.INVLDREQ);
      }
      break;
    case 'BODY':
      try {
        // eslint-disable-next-line no-param-reassign
        parsedRequest.body = JSON.parse(value);
      } catch (error) {
        throwAppError(ReqlineMessages.INVALID_JSON_QUERY, ERROR_CODE.INVLDREQ);
      }
      break;
    default:
      throwAppError(ReqlineMessages.INVALID_JSON_BODY, ERROR_CODE.INVLDREQ);
  }
}

function buildFullUrl(baseUrl, queryParams) {
  if (!queryParams || Object.keys(queryParams).length === 0) {
    return baseUrl;
  }

  const queryString = Object.keys(queryParams)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(queryParams[key])}`)
    .join('&');

  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}${queryString}`;
}

function parseReqlineStatement(statement) {
  const segments = statement.split('|');

  if (segments.length < 2) {
    throwAppError(ReqlineMessages.MISSING_HTTP_URL_SECTION, ERROR_CODE.INVLDREQ);
  }

  const parsedRequest = {
    method: '',
    url: '',
    headers: {},
    query: {},
    body: {},
    full_url: '',
  };

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];

    if (i > 0 && !segment.startsWith(' ')) {
      throwAppError(ReqlineMessages.INVALID_PIPE_SPACING, ERROR_CODE.INVLDREQ);
    }
    if (i < segments.length - 1 && !segment.endsWith(' ')) {
      throwAppError(ReqlineMessages.INVALID_PIPE_SPACING, ERROR_CODE.INVLDREQ);
    }

    const trimmedSegment = segment.trim();

    if (i === 0) {
      parseHttpSection(trimmedSegment, parsedRequest);
    } else if (i === 1) {
      parseUrlSection(trimmedSegment, parsedRequest);
    } else {
      parseAdditionalSection(trimmedSegment, parsedRequest);
    }
  }

  if (!parsedRequest.method) {
    throwAppError(ReqlineMessages.MISSING_HTTP_KEYWORD, ERROR_CODE.INVLDREQ);
  }
  if (!parsedRequest.url) {
    throwAppError(ReqlineMessages.MISSING_URL_KEYWORD, ERROR_CODE.INVLDREQ);
  }

  parsedRequest.full_url = buildFullUrl(parsedRequest.url, parsedRequest.query);

  return parsedRequest;
}

module.exports = { parseReqlineStatement };
