import { useEffect, useState } from "react";

function formatIST(date: Date) {
  const ist = new Date(date.getTime() + (date.getTimezoneOffset() + 330) * 60000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(ist.getHours())}:${pad(ist.getMinutes())}:${pad(ist.getSeconds())} IST`;
}

export function useISTClock() {
  const [time, setTime] = useState(() => formatIST(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setTime(formatIST(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  return time;
}
