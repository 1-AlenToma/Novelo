export default class {
    editText: string;
    edithWith?: string;
    color?: string;
    novel: string;

    constructor(editText: string, novel: string, editWith?: string, color?: string) {
        this.editText = editText;
        this.novel = novel;
        this.edithWith = editWith;
        this.color = color;
    }
}