"use client";

import { deleteAccount } from "@/app/actions";
import { deleteAnswers } from "../baseline/answer-store";
import { deleteRecordings } from "../sound-test/store";
import { clearBrowserProgress } from "../sound-trainer/store";
import { AskFirst } from "./ask-first";

export const DeleteAccount = () => (
  <AskFirst
    button="Delete my account"
    question="Delete everything now?"
    yes="Delete everything"
    no="Keep my account"
    waiting="Deleting"
    act={async () => {
      // Browser data goes first, because the account step leaves this page.
      await Promise.allSettled([deleteRecordings(), deleteAnswers(), clearBrowserProgress()]);
      await deleteAccount();
    }}
  />
);
