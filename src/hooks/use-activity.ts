import { useEffect, useState } from "react";
import { getActivity, subscribe, type Activity } from "@/lib/activity-store";

export function useActivity() {
  const [events, setEvents] = useState<Activity[]>([]);
  useEffect(() => {
    setEvents(getActivity());
    return subscribe((e) => setEvents([...e]));
  }, []);
  return events;
}
