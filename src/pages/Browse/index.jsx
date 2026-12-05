import { Button } from "../../components/Buttons";

import { CheckCircle, Trash, QuestionMark } from "lucide-preact";

export function Browse() {
  return (
    <>
      <h1 class="font-bold">This is the browse page</h1>
      <div class="flex flex-row gap-2">
        <Button>
          <CheckCircle />
          This is a primary button
        </Button>
        <Button variant="secondary">
          <QuestionMark />
          This is a secondary button
        </Button>
        <Button variant="destructive">
          <Trash />
          This is a destructive button
        </Button>
      </div>
    </>
  );
}
