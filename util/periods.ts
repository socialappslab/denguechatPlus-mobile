import { TFunction } from "i18next";
import moment from "moment";

export interface DateRange {
  from: string;
  to: string;
}

export interface Period {
  key: string;
  label: (t: TFunction) => string;
  range: () => DateRange;
}

const DATE_FORMAT = "YYYY-MM-DD";

const TODAY: Period = {
  key: "today",
  label: (t) => t("periods.today"),
  range: () => {
    const today = moment().format(DATE_FORMAT);
    return { from: today, to: today };
  },
};

function since(amount: number, unit: "days" | "months" | "years"): Period {
  return {
    key: `${amount}-${unit}`,
    label: (t) => t(`periods.${unit}`, { count: amount }),
    range: () => ({
      from: moment().subtract(amount, unit).format(DATE_FORMAT),
      to: moment().format(DATE_FORMAT),
    }),
  };
}

export const BRIGADE_PERIODS: Period[] = [
  TODAY,
  since(15, "days"),
  since(2, "months"),
  since(6, "months"),
  since(1, "years"),
];
export const DEFAULT_BRIGADE_PERIOD = BRIGADE_PERIODS[2];

export const DATA_PERIODS: Period[] = [
  TODAY,
  since(30, "days"),
  since(6, "months"),
  since(1, "years"),
];
export const DEFAULT_DATA_PERIOD = DATA_PERIODS[1];
