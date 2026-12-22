import { AuthForm } from '../../components/AuthForm';
import { translationProps } from '../../lib/pageProps';

export default function LoginPage() {
  return <AuthForm mode="login" />;
}

export const getStaticProps = translationProps;
