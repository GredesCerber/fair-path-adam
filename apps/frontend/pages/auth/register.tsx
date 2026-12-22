import { AuthForm } from '../../components/AuthForm';
import { translationProps } from '../../lib/pageProps';

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}

export const getStaticProps = translationProps;
