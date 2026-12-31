import Button from '@/core/components/atoms/button';
import appConfig from '@/core/config/app-config';

const YourDataLinks = () => (
  <div className="flex flex-wrap gap-2">
    <Button variant="secondary" size="sm" href="/privacy">
      Privacy
    </Button>
    <Button variant="secondary" size="sm" href={`${appConfig.accountsOrigin}/terms`} leavesApp>
      Terms
    </Button>
    <Button variant="secondary" size="sm" href="/security">
      Security
    </Button>
  </div>
);

export default YourDataLinks;
