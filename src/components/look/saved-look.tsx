/** Sets the text size and the movement that were chosen in Settings before anything is shown. */
const SCRIPT = `try{for(const name of["text","movement"]){const value=localStorage.getItem("wellanswered-"+name);if(value)document.documentElement.dataset[name]=value}}catch{}`;

export const SavedLook = () => <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
