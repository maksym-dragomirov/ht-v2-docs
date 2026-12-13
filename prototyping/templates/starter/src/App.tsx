import { useState } from "react"
import { Button } from "@/components/ui/button"

export function App() {
  const [checked, setChecked] = useState(false)

  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col items-start justify-center gap-5 px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Prototype starter</h1>
      <p role="status" className="text-muted-foreground">
        {checked ? "Local state updated." : "Test the button’s local state."}
      </p>
      <Button type="button" onClick={() => setChecked(!checked)}>
        {checked ? "Reset check" : "Run check"}
      </Button>
    </main>
  )
}
