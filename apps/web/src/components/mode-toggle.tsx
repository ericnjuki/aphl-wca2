"use client";

import { SunIcon } from "@radix-ui/react-icons";
import { Moon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { getCurrentTheme, handleThemeChange } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** className tweaks the button, e.g. the website header shows it as a bare icon. */
export function ModeToggle({ className }: { className?: string }) {
  return (
    <TooltipProvider disableHoverableContent>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <Button
            className={cn("rounded-full w-8 h-8 bg-background mr-2", className)}
            variant="outline"
            size="icon"
            onClick={() => {
              const theme = localStorage.getItem("theme") || getCurrentTheme();
              handleThemeChange(theme === "dark" ? "light" : "dark");
            }}
          >
            <SunIcon className="w-[1.2rem] h-[1.2rem] rotate-90 scale-0 transition-transform ease-in-out duration-500 dark:rotate-0 dark:scale-100" />
            <Moon className="absolute w-[1.2rem] h-[1.2rem] rotate-0 scale-100 transition-transform ease-in-out duration-500 dark:-rotate-90 dark:scale-0" />
            <span className="sr-only">Switch Theme</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Switch Theme</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
