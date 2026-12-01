import { queryOptions } from "@tanstack/react-query";
import { parseBpmn } from "./bpmn-model";

export type ModelKey = "asIs" | "final";

export type ModelSource = {
  key: ModelKey;
  title: string;
  description: string;
  /** Path of the saved model file, served from public/models. */
  path: string;
  originalFileName: string;
};

export const MODEL_SOURCES: ModelSource[] = [
  {
    key: "asIs",
    title: "As-is model",
    description: "The process as documented at the start of the project.",
    path: "/models/as-is-process.bpmn",
    originalFileName: "As_Is_Process.bpmn",
  },
  {
    key: "final",
    title: "Final model",
    description: "The redesigned process submitted as the project's final model.",
    path: "/models/final-process.bpmn",
    originalFileName: "TPC_Final.bpmn",
  },
];

// Fetched in the browser only: the files are static and parsing needs DOMParser.
export const modelQueryOptions = (source: ModelSource) =>
  queryOptions({
    queryKey: ["bpmn-model", source.key],
    queryFn: async () => {
      const res = await fetch(source.path);
      if (!res.ok) throw new Error(`Could not load ${source.originalFileName} (${res.status}).`);
      const xml = await res.text();
      return { xml, parsed: parseBpmn(xml) };
    },
    staleTime: Infinity,
    retry: 1,
  });
