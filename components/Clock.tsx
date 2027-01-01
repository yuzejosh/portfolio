import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Australia/Melbourne" });
const subscribe = (update: () => void) => {
  const timer = setInterval(update, 1000);
  return () => clearInterval(timer);
};

export default function Clock() {
  const time = useSyncExternalStore(subscribe, () => format.format(new Date()), () => "");
  return <p className="clock">Melbourne <time>{time}</time></p>;
}
