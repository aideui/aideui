"use client";

import { AddCircleLinear, Pen2Linear } from "@aideui/core/icons";
import { clients, type Project } from "./_data";
import { TemplateFormModal } from "./_modals";
import { addProject } from "./_records";

export function createProjectFromForm(values: Record<string, string>) {
  return addProject({
    name: values["Project Name"],
    client: values.Client,
    dueDate: values["Due Date"],
    budget: values.Budget,
    description: values.Description ?? "",
  });
}

const clientOptions = [...new Set(clients.map((client) => client.company))];

export function ProjectFormModal({
  mode,
  open,
  project,
  onClose,
  onSubmit,
}: {
  mode: "add" | "edit";
  open: boolean;
  project?: Project;
  onClose: () => void;
  onSubmit: (values: Record<string, string>) => string | void;
}) {
  const isEdit = mode === "edit";
  return (
    <TemplateFormModal
      open={open}
      title={isEdit ? "Edit Project" : "Add Project"}
      fields={[
        { label: "Project Name", value: project?.name, placeholder: "Project Name" },
        ...(isEdit ? [] : [{ label: "Client", placeholder: "Select Client", options: clientOptions }]),
        { label: "Due Date", value: project?.dueDate, placeholder: "Due Date" },
        { label: "Budget", value: project?.budget, placeholder: "$0.00" },
        { label: "Description", value: project?.description, placeholder: "Project description", optional: true },
      ]}
      submitIcon={isEdit ? <Pen2Linear size={18} /> : <AddCircleLinear size={18} />}
      submitLabel={isEdit ? "Save Changes" : "Add Project"}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
