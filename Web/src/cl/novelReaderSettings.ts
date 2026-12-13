/* javascript-obfuscator:disable */
export default class novelReaderSettings {
  public backGroundColor: string;

  public fontSize: number;

  public lineHeight: number;

  public fontFamily: string;

  public margin: number;

  public novel?: {novel: string, parserName: string};

  public selectedParser?: string;

  public voice?: string;

  public pitch?: number;

  public rate?: number;

  public systemLanguage: string;

  public translatorLanguage?: string;

  public useAppSentianceBreaker: boolean;

  public maxCharLength: number;

  constructor(
    backGroundColor: string,
    fontSize: number,
    lineHeight: number,
    fontFamliy: string,
    margin: number
  ) {
    this.backGroundColor = backGroundColor;
    this.fontSize = fontSize;
    this.lineHeight = lineHeight;
    this.fontFamily = fontFamliy;
    this.margin = margin;
    this.systemLanguage = "en-GB";
    this.translatorLanguage = "default";
    this.maxCharLength=100;
    this.useAppSentianceBreaker = false;
  }

  static ID = function () {
    // Math.random should be unique because of its seeding algorithm.
    // Convert it to base 36 (numbers + letters), and grab the first 9 characters
    // after the decimal.
    return 'User_' + Math.random().toString(36).substr(2, 9);
  };

  static default = () => {
    var item = new novelReaderSettings(
      "#ffff",
      novelReaderSettings.fontSizes[0],
      20,
      'Normal',
      novelReaderSettings.margin[0]
    );
    item.maxCharLength = 100;
    item.pitch = 1.0;
    item.rate = 0.90;
    item.useAppSentianceBreaker = false;
    return item;
  }

  public static backGroundColor = [
    { name: 'Light gray', backGroundColor: '#F4F4F4', color: '#2b2b2b' },
    { name: 'Light blue', backGroundColor: '#E9EBEE', color: '#2b2b2b' },
    { name: 'Light yellow', backGroundColor: '#F4F4E4', color: '#2b2b2b' },
    { name: 'Sepia', backGroundColor: '#EAE4D3', color: '#2b2b2b' },
    { name: 'Dark blue', backGroundColor: '#D5D8DC', color: '#2b2b2b' },
    { name: 'Dark yellow', backGroundColor: '#FAFAC8', color: '#2b2b2b' },
    { name: 'Wood grain', backGroundColor: '#EFEFAB', color: '#2b2b2b' },
    { name: 'White', backGroundColor: '#ffff', color: '#2b2b2b' },
    { name: 'Dark', backGroundColor: '#232323', color: 'rgba(255,255,255,0.6)' },
  ]


  public static fontFamily = {
    Normal: 'normal',
    "Cardiff Italic": "cardiffitalic",
    "Droid Serif": "droidserif",
    "Free Serif": "freeserif",
    "Junicode Bold": "junicodebold",
    "LibreBaskerville": "librebaskerville",
    "Linux Libertine": "linuxlibertine",
    "LISTFCEI": "listfcei",
    "Newathenaunicode": "newathenaunicode",
    "Open Baskerville": "openbaskerville",
    "Oxford": "oxford",
    "Portland Ldo": "portlandldo",
    "Queens Park": "queenspark",
    "Source Sans Pro": "sourcesanspro",
    "Texgyrebonum": "texgyrebonum",
    "Theano Didot": "theanodidot"
  };

  public static fontSizes = [18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40];
  public static margin = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

}
