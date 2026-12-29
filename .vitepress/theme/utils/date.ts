/** 日期格式化配置项 */
export interface DateFormatOptions {
  /** 目标语言区域代码，默认 `zh-CN` */
  locale?: string;
  /** 日期显示风格，默认 `long` */
  dateStyle?: Intl.DateTimeFormatOptions["dateStyle"];
}

/** 单分钟毫秒数 */
const MS_PER_MINUTE = 60_000;

/** 单小时毫秒数 */
const MS_PER_HOUR = 3_600_000;

/** 单天毫秒数 */
const MS_PER_DAY = 86_400_000;

/** 1 分钟内的本地化文案 */
const JUST_NOW_LABELS: Record<string, string> = {
  "zh-CN": "刚刚",
  "en-US": "just now",
  "ja-JP": "たった今",
};

/** `Intl.DateTimeFormat` 实例缓存 */
const DATE_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/** `Intl.RelativeTimeFormat` 实例缓存 */
const RELATIVE_FORMATTERS = new Map<string, Intl.RelativeTimeFormat>();

/**
 * 将输入值解析为有效 `Date`，空值或非法值返回 `null`
 * @param input - 原始日期值
 * @returns 有效日期对象或 `null`
 */
function parseValidDate(input: string | number | Date | null | undefined): Date | null {
  if (input === null || input === undefined || input === "") return null;
  const parsed = input instanceof Date ? input : new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * 获取或创建缓存的日期格式化器
 * @param locale - 语言区域代码
 * @param dateStyle - 日期显示风格
 * @returns `Intl.DateTimeFormat` 实例
 */
function getDateFormatter(
  locale: string,
  dateStyle: Intl.DateTimeFormatOptions["dateStyle"],
): Intl.DateTimeFormat {
  const key = `${locale}:${dateStyle ?? "long"}`;
  let formatter = DATE_FORMATTERS.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { dateStyle: dateStyle ?? "long" });
    DATE_FORMATTERS.set(key, formatter);
  }
  return formatter;
}

/**
 * 获取或创建缓存的相对时间格式化器
 * @param locale - 语言区域代码
 * @returns `Intl.RelativeTimeFormat` 实例
 */
function getRelativeFormatter(locale: string): Intl.RelativeTimeFormat {
  let formatter = RELATIVE_FORMATTERS.get(locale);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    RELATIVE_FORMATTERS.set(locale, formatter);
  }
  return formatter;
}

/**
 * 将日期格式化为本地化长日期字符串
 * @param date - 日期对象、时间戳或日期字符串
 * @param options - 格式化选项
 * @returns 格式化后的日期字符串，空值或非法日期返回空字符串
 */
export function formatDate(
  date: string | number | Date | null | undefined,
  options: DateFormatOptions = {},
): string {
  const target = parseValidDate(date);
  if (!target) return "";

  const { locale = "zh-CN", dateStyle = "long" } = options;
  return getDateFormatter(locale, dateStyle).format(target);
}

/**
 * 计算并格式化相对于当前时间的本地化相对时间文本
 * @param date - 目标日期对象、时间戳或日期字符串
 * @param locale - 语言区域代码，默认 `zh-CN`
 * @returns 相对时间字符串，空值或非法日期返回空字符串
 */
export function formatRelativeTime(
  date: string | number | Date | null | undefined,
  locale: string = "zh-CN",
): string {
  const target = parseValidDate(date);
  if (!target) return "";

  const diffMs = Date.now() - target.getTime();
  const absMs = Math.abs(diffMs);
  const formatter = getRelativeFormatter(locale);

  if (absMs < MS_PER_MINUTE) {
    return JUST_NOW_LABELS[locale] ?? formatter.format(0, "second");
  }

  const sign = diffMs >= 0 ? -1 : 1;
  if (absMs < MS_PER_HOUR) {
    return formatter.format(sign * Math.floor(absMs / MS_PER_MINUTE), "minute");
  }
  if (absMs < MS_PER_DAY) {
    return formatter.format(sign * Math.floor(absMs / MS_PER_HOUR), "hour");
  }

  const absDays = Math.floor(absMs / MS_PER_DAY);
  if (absDays < 7) {
    return formatter.format(sign * absDays, "day");
  }
  if (absDays < 30) {
    return formatter.format(sign * Math.floor(absDays / 7), "week");
  }
  if (absDays < 365) {
    return formatter.format(sign * Math.floor(absDays / 30), "month");
  }
  return formatter.format(sign * Math.floor(absDays / 365), "year");
}
