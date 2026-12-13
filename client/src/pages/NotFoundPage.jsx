import { MapPinOff } from "lucide-react";

import Card from "../components/Card.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { ButtonLink } from "../components/Button.jsx";

function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={MapPinOff}
        title="Page not found"
        message="The page you are looking for does not exist."
        action={<ButtonLink to="/">Back to dashboard</ButtonLink>}
      />
    </Card>
  );
}

export default NotFoundPage;
