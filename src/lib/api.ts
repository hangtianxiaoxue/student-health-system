/**
 * 统一的 API 请求工具函数
 * 自动处理 credentials（cookies）
 */

export async function apiRequest(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  // 默认包含 credentials，确保发送 cookies
  const requestOptions: RequestInit = {
    ...options,
    credentials: 'include',
  };

  // 如果是 GET 或 HEAD 请求，自动添加 headers（如果没有的话）
  if (
    ['GET', 'HEAD'].includes(options.method || 'GET') &&
    !options.headers
  ) {
    requestOptions.headers = {
      'Content-Type': 'application/json',
    };
  }

  return fetch(url, requestOptions);
}

export async function apiGet(url: string): Promise<Response> {
  return apiRequest(url, { method: 'GET' });
}

export async function apiPost(
  url: string,
  data?: any,
  isFormData = false
): Promise<Response> {
  const options: RequestInit = {
    method: 'POST',
  };

  if (isFormData) {
    options.body = data; // FormData
  } else if (data) {
    options.headers = {
      'Content-Type': 'application/json',
    };
    options.body = JSON.stringify(data);
  }

  return apiRequest(url, options);
}

export async function apiPut(
  url: string,
  data?: any
): Promise<Response> {
  return apiRequest(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}

export async function apiDelete(url: string): Promise<Response> {
  return apiRequest(url, { method: 'DELETE' });
}

export async function apiPatch(
  url: string,
  data?: any
): Promise<Response> {
  return apiRequest(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}
