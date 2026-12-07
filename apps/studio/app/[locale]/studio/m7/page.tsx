import { permanentRedirect } from 'next/navigation';
import { isStudioLocale } from '../../../../lib/locale-routing';

export default async function LegacyLocalizedEffectsQaRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  permanentRedirect(isStudioLocale(locale) ? `/${locale}/studio/effects-qa` : '/en/studio/effects-qa');
}
