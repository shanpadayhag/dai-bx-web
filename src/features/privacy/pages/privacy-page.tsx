import ArticleSection from '@/core/components/molecules/article-section';
import ArticlePage from '@/core/components/templates/article-page';
import appConfig from '@/core/config/app-config';
import FactList from '@/features/privacy/components/fact-list';
import {
  noticeCookies,
  PRIVACY_NOTICE_UPDATED_ON,
  serviceProviders,
  storedItems,
} from '@/features/privacy/entities/privacy-notice';

type PrivacyPageProps = {
  contactEmail: string;
};

const PrivacyPage = ({ contactEmail }: PrivacyPageProps) => {
  const contactLink = <a href={`mailto:${contactEmail}`}>{contactEmail}</a>;
  const accountsPrivacyLink = (
    <a href={`${appConfig.accountsOrigin}/privacy`}>Accounts’ privacy page</a>
  );

  return (
    <ArticlePage
      title="Privacy"
      summary="What DaiBX keeps about you, why, where and for how long."
      updatedOn={PRIVACY_NOTICE_UPDATED_ON}
    >
      <ArticleSection title="Who is responsible">
        <p>
          Shan Padayhag, in the Philippines, runs DaiBX and is its data protection officer. Write to{' '}
          {contactLink} about anything on this page.
        </p>
        <p>
          Shan can reach the database to keep it running, but reads what you wrote only when you
          ask, for example to fix a problem for you.
        </p>
        <p>
          You sign in with Accounts, which the same person runs. It keeps your password, codes and
          email address, and {accountsPrivacyLink} says how. DaiBX never sees your password or
          codes.
        </p>
      </ArticleSection>

      <ArticleSection title="What is kept">
        <FactList
          facts={storedItems.map((storedItem) => ({
            key: storedItem.what,
            term: storedItem.what,
            detail: storedItem.why,
            durationLabel: 'Kept',
            duration: storedItem.keptFor,
          }))}
        />
        <p>
          We need your account details, settings, session and everything you write to give you the
          service you signed up for. We keep the counts, logs and backups because we have a
          legitimate interest in keeping DaiBX safe and working.
        </p>
        <p>
          People write about their health, money and family in tasks and notes. We treat all of it
          as private: it never goes into a log, and no company but the ones below handles it.
        </p>
      </ArticleSection>

      <ArticleSection title="In your browser">
        <p>
          DaiBX sets three cookies, all needed for signing in. There are no advertising or tracking
          cookies, and no analytics.
        </p>
        <FactList
          facts={noticeCookies.map((noticeCookie) => ({
            key: noticeCookie.name,
            term: <code className="font-mono text-sm">{noticeCookie.name}</code>,
            detail: noticeCookie.purpose,
            durationLabel: 'Lasts',
            duration: noticeCookie.lasts,
          }))}
        />
        <p>
          Your browser also remembers your colors and the last board, group and view you opened.
          Signing out clears everything but the colors.
        </p>
      </ArticleSection>

      <ArticleSection title="Where it is and who handles it">
        <p>These companies handle the data for us, and only to run DaiBX:</p>
        <ul className="grid list-disc gap-1.5 pl-5">
          {serviceProviders.map((serviceProvider) => (
            <li key={serviceProvider.name}>
              <strong className="font-medium">{serviceProvider.name}</strong> {serviceProvider.role}
              .
            </li>
          ))}
        </ul>
        <p>
          That means your data leaves the Philippines. It is never sold, shared with advertisers or
          used to train AI.
        </p>
      </ArticleSection>

      <ArticleSection title="Your rights">
        <p>
          You can see and change everything you wrote in the app, and your name and email in{' '}
          <a href={`${appConfig.accountsOrigin}/account`}>Accounts</a>. Deleting your account there
          erases everything here at once, except the security log, which has no name in it. Backups
          are gone within 15 days.
        </p>
        <p>
          Write to {contactLink} from the address on your account to get a copy of everything DaiBX
          keeps about you, as a file other programs can read. You can also ask us to correct your
          data, or object to how it’s used. You’ll get an answer within 30 days.
        </p>
        <p>
          If the answer isn’t good enough, you can complain to the National Privacy Commission at{' '}
          <a href="https://privacy.gov.ph">privacy.gov.ph</a>, or to the data protection authority
          where you live.
        </p>
        <p>
          If your data is ever exposed in a way that could harm you, we’ll tell you and the
          Commission within 72 hours of finding out.
        </p>
      </ArticleSection>
    </ArticlePage>
  );
};

export default PrivacyPage;
