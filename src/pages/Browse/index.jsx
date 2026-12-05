import { Button } from "../../components/Buttons";
import { TextField } from "../../components/TextField";

import { Check, X, CheckCircle, Trash, QuestionMark } from "lucide-preact";

export function Browse() {
  return (
    <>
      <div class="mx-5 flex flex-col gap-6">
        {/* Buttons */}
        <h1 class="font-bold">This is the browse page</h1>
        <div class="flex flex-row gap-2">
          <Button>
            <CheckCircle />
            Primary
          </Button>
          <Button variant="secondary">
            <QuestionMark />
            Secondary
          </Button>
          <Button variant="destructive">
            <Trash />
            Destructive
          </Button>
        </div>

        {/* Texts */}
        <div class="flex w-fit flex-col gap-2">
          <div class="flex flex-row gap-2">
            <TextField id="fname" label="First Name:" type="text" />
            <TextField id="lname" label="Last Name:" type="text" />
          </div>
          <TextField
            id="email"
            label="Email:"
            type="email"
            placeholder="johndoe@gmail.com"
            value="shit"
          />
          <TextField id="password" label="Password:" type="password" />
          <TextField id="date" label="Date of Birth:" type="date" />
          <TextField id="address" label="Address:" type="text" />
          <div class="flex flex-row gap-2 pt-1">
            <Button variant="primary" class="bg-ctp-blue!">
              <Check />
              Sign Up
            </Button>
            <Button variant="secondary">
              <X />
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
