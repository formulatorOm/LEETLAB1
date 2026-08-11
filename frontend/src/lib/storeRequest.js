import toast from "react-hot-toast";

/**
 * Runs an async store request with the loading flag / logging / toast handling
 * that every zustand action in this app repeats.
 *
 * @param {Function} set zustand setter
 * @param {Object} options
 * @param {string} [options.loadingKey] store flag toggled around the request
 * @param {Function} options.request performs the request and returns the response
 * @param {Function} [options.onSuccess] receives the response
 * @param {Function} [options.onError] receives the error
 * @param {boolean} [options.successToast] toast res.data.message on success
 * @param {string} [options.successMessage] fixed toast shown on success
 * @param {string} [options.errorMessage] toast shown on failure
 * @param {string} [options.errorLog] console label used on failure
 */
export const runStoreRequest = async (
  set,
  {
    loadingKey,
    request,
    onSuccess,
    onError,
    successToast = false,
    successMessage,
    errorMessage,
    errorLog,
  }
) => {
  if (loadingKey) set({ [loadingKey]: true });
  try {
    const res = await request();
    onSuccess?.(res);
    if (successMessage) toast.success(successMessage);
    else if (successToast) toast.success(res.data.message);
    return res;
  } catch (error) {
    console.log(errorLog ?? errorMessage ?? "Request failed", error);
    onError?.(error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    if (loadingKey) set({ [loadingKey]: false });
  }
};
