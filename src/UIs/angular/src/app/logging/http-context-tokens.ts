import { HttpContextToken } from '@angular/common/http';

export const USE_ASSOCIATION_TOKEN =
    new HttpContextToken<boolean>(() => false);

/**
 * When the global interceptor shows a "Success" toast for a request.
 *  - 'auto' (default): only for actions (save/create/update/delete), never for data loads
 *  - 'always': show it even for a load
 *  - 'never': don't show it (the page gives its own feedback)
 * Usage: this.http.post(url, body, { context: new HttpContext().set(SUCCESS_TOAST, 'never') })
 */
export type SuccessToastMode = 'auto' | 'always' | 'never';

export const SUCCESS_TOAST =
    new HttpContextToken<SuccessToastMode>(() => 'auto');