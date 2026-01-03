"use client"

import * as React from "react"
import { GripVertical } from "lucide-react"
import { Group, Panel, Separator } from "react-resizable-panels"

import { cn } from "@/lib/utils"

function ResizablePanelGroup({
  className,
  ...props
}: React.ComponentProps<typeof Group>) {
  return (
    <Group
      className={cn("flex h-full w-full", className)}
      {...props}
    />
  )
}

function ResizablePanel({
  className,
  ...props
}: React.ComponentProps<typeof Panel>) {
  return (
    <Panel
      className={cn("overflow-hidden", className)}
      {...props}
    />
  )
}

function ResizableHandle({
  withHandle,
  className,
  ...props
}: React.ComponentProps<typeof Separator> & {
  withHandle?: boolean
}) {
  return (
    <Separator
      className={cn(
        "relative flex items-center justify-center bg-border",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1",
        // Horizontal orientation (panels side by side) - render as vertical bar
        "[aria-orientation=horizontal]:w-1 [aria-orientation=horizontal]:h-full [aria-orientation=horizontal]:cursor-col-resize",
        // Vertical orientation (panels stacked) - render as horizontal bar
        "[aria-orientation=vertical]:h-1 [aria-orientation=vertical]:w-full [aria-orientation=vertical]:cursor-row-resize",
        "[aria-orientation=vertical]>[data-handle]:rotate-90",
        className
      )}
      {...props}
    >
      {withHandle && (
        <div data-handle className="z-10 flex h-4 w-3 items-center justify-center rounded-sm border bg-border">
          <GripVertical className="h-2.5 w-2.5" />
        </div>
      )}
    </Separator>
  )
}

export { ResizablePanelGroup, ResizablePanel, ResizableHandle }
