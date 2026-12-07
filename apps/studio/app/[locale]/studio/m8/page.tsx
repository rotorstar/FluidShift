import { permanentRedirect } from 'next/navigation';
import { isStudioLocale } from '../../../../lib/locale-routing';

export default async function LegacyLocalizedComponentsQaRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  permanentRedirect(isStudioLocale(locale) ? `/${locale}/studio/components-qa` : '/en/studio/components-qa');
}
