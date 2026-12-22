import { useAuth } from '@woven/data';

/** Id of the signed-in user ('' while unknown: queries stay disabled). */
export const useUserId = () => useAuth().session?.user.id ?? '';
