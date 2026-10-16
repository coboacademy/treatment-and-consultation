import { useTranslation } from 'react-i18next';

type LocaleText = {
  km: string;
  en: string;
};

export function useLocale() {
  const { i18n } = useTranslation();

  const locale = (text: LocaleText): string => {
    const lang = i18n.language.split('-')[0];

    return text[lang as keyof LocaleText] ?? text.en;
  };

  return { locale };
}
