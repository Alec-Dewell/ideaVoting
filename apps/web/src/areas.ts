import { VALUE_AREAS, type Idea, type ValueArea } from '@idea-voting/shared';

/**
 * What staff see for each value area. Jira keeps the official name.
 * IV-39 moves these to the database, so an admin can change them.
 */
export const AREA_NAMES: Record<ValueArea, string> = {
  'Productivity Gain': 'Save time',
  'Employee Experience': 'Make work better',
  'Risk Reduction': 'Avoid mistakes',
  'Revenue Generation': 'Win more work',
  'Enabling Scale': 'Help us grow',
  'Core Metric Performance': 'Hit our targets',
  'Candidate / Client Experience': 'Better for candidates and clients',
  'Future Proofing': 'Ready for what is next',
  'Cost Reduction': 'Cut costs',
};

/** The value areas that at least one of these ideas has. */
export const areasInUse = (ideas: Idea[]) =>
  VALUE_AREAS.filter((area) =>
    ideas.some((idea) => idea.valueAreas.includes(area)),
  );

export const readArea = (value: string | null): ValueArea | undefined =>
  VALUE_AREAS.find((area) => area === value);

export const nameAreas = (idea: Idea) =>
  idea.valueAreas.map((area) => AREA_NAMES[area]).join(', ');
