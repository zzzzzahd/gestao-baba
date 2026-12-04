package br.app.draftplay.replay;

import androidx.core.content.FileProvider;

/**
 * FileProvider próprio do módulo (classe distinta para não colidir com o FileProvider que o app
 * do Capacitor já declara). Usado só quando o USUÁRIO escolhe "Compartilhar" um clipe.
 */
public class ReplayFileProvider extends FileProvider {
}
