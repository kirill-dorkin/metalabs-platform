import { FileTypeValidator, MaxFileSizeValidator, ParseFilePipe } from "@nestjs/common";

// проверяет файл до контроллера: первая неудача, и клиент получает 400
export const gifPipe = new ParseFilePipe({
  validators: [
    // ▸ 3
    new MaxFileSizeValidator({
      maxSize: 5 * 1024 * 1024,
      message: "Гифка больше 5 МБ",
    }),
    new FileTypeValidator({ fileType: /gif/ }),
    // ◂
  ],
});
