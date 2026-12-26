import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import { DATE_TIME_DISPLAY_FORMAT } from '@/utils/format';

dayjs.extend(customParseFormat);

export const REQUEST_DATE_VALUE_FORMAT = 'DD-MM-YYYY HH:mm';

export const formatRequestDate = (date?: string | null) =>
  date
    ? dayjs(date, REQUEST_DATE_VALUE_FORMAT).format(DATE_TIME_DISPLAY_FORMAT)
    : '—';
