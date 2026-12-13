"use client";
import { Button } from "@/components/ui/button";

// Кнопка «Повторить»: заново открывает экран в состоянии успеха.
export function RetryButton({ href }: { href: string }) {
  return (
    <Button type="button" onClick={() => window.location.assign(href)}>
      Повторить
    </Button>
  );
}
