export const getErrorMessage = (error, fallback) => {
  console.error(error);

  const data = error.response?.data;
  if (data?.message) return data.message;
  if (data?.error) return `${data.error} (HTTP ${error.response?.status})`;
  if (error.message) return error.message;
  return fallback;
};
