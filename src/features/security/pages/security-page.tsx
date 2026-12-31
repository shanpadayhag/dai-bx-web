import ArticleSection from '@/core/components/molecules/article-section';
import ArticlePage from '@/core/components/templates/article-page';
import appConfig from '@/core/config/app-config';

type SecurityPageProps = {
  contactEmail: string;
};

const SECURITY_PAGE_UPDATED_ON = '5 January 2027';

const SecurityPage = ({ contactEmail }: SecurityPageProps) => (
  <ArticlePage
    title="Security"
    summary="How DaiBX protects what you write, and how to tell us when something is wrong."
    updatedOn={SECURITY_PAGE_UPDATED_ON}
  >
    <ArticleSection title="Report a problem">
      <p>
        Please tell us privately, so nobody can use it before it’s fixed. The best way is{' '}
        <a href={appConfig.securityReportUrl}>the private form on GitHub</a>. You can also write to{' '}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
      <p>
        Say what you found, how to repeat it, and what someone could do with it. You get an answer
        within 7 days. A serious problem is fixed within 7 days after that.
      </p>
      <p>
        Use your own account and your own data. If you reach someone else’s, stop and tell us. There
        is no paid bounty.
      </p>
    </ArticleSection>

    <ArticleSection title="We never ask for your password or codes">
      <p>
        Not by email, not in a message, not on a call. Anyone who does is not us, so please report
        them.
      </p>
      <p>DaiBX has two addresses, and you type a password at only the second:</p>
      <ul className="grid list-disc gap-1.5 pl-5">
        <li>
          <strong className="font-medium">{new URL(appConfig.siteOrigin).host}</strong> is the app.
        </li>
        <li>
          <strong className="font-medium">{new URL(appConfig.accountsOrigin).host}</strong> is where
          you sign in.
        </li>
      </ul>
    </ArticleSection>

    <ArticleSection title="What protects your data">
      <ul className="grid list-disc gap-1.5 pl-5">
        <li>Signing in takes a password and a code from your phone.</li>
        <li>Everything travels encrypted, and is stored encrypted.</li>
        <li>
          Each person can only reach their own data, and a test checks that for every request.
        </li>
        <li>A page runs only the scripts it was built with.</li>
        <li>What you write never goes into a log.</li>
        <li>
          A backup is made every night, encrypted before it is stored, and tried out each time.
        </li>
      </ul>
    </ArticleSection>

    <ArticleSection title="What we follow">
      <p>
        We check DaiBX against Level 2 of the OWASP Application Security Verification Standard, and
        against all 93 controls of ISO/IEC 27001.{' '}
        <a href={appConfig.complianceUrl}>Each answer is public</a>, with a pointer to its proof.
      </p>
      <p>It’s our own check, not a certificate. No outside auditor has looked at it.</p>
    </ArticleSection>
  </ArticlePage>
);

export default SecurityPage;
