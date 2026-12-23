import { Alert } from "antd";
import type { WorkspaceSection as Section } from "@/application/v2/workspace";
import Draws from "./Draws";
import LogServiceSettings from "./LogServiceSettings";
import Records from "./Records";
import { views } from "./resources";

function sectionHeading(section: Section) {
  switch (section) {
    case "log_service":
      return {
        category: "Configuration",
        title: "Log Service",
        description: "Manage processing and database integrations.",
      };
    case "draw":
      return {
        category: "Competition workspace",
        title: views.draw.label,
        description: "Manage draw groups, placements, and knockout brackets.",
      };
    case "match_schedule":
      return {
        category: "Competition workspace",
        title: views.match_schedule.label,
        description: "Review matches and assign their running order.",
      };
    default:
      return {
        category: "Competition workspace",
        title: views[section].label,
        description: "Browse and manage records for this section.",
      };
  }
}

function SectionContent({
  section,
  isAdmin,
}: {
  section: Section;
  isAdmin: boolean;
}) {
  switch (section) {
    case "log_service":
      return <LogServiceSettings isAdmin={isAdmin} />;
    case "draw":
      return <Draws />;
    default:
      return <Records key={section} resource={section} isAdmin={isAdmin} />;
  }
}

export default function WorkspaceSection({
  section,
  isAdmin,
  signOutError,
}: {
  section: Section;
  isAdmin: boolean;
  signOutError: Error | null;
}) {
  const { category, title, description } = sectionHeading(section);
  return (
    <main className="v2-content">
      <div className="v2-heading">
        <span>{category}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {signOutError && (
        <Alert className="mb-4" type="error" title={signOutError.message} />
      )}
      <section className="v2-panel">
        <SectionContent section={section} isAdmin={isAdmin} />
      </section>
    </main>
  );
}
