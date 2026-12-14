(function(){
  'use strict';

  var $ = function(id){
    return document.getElementById(id);
  };

  var d = document.body.dataset;

  var sets = {
    up: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lo: "abcdefghijklmnopqrstuvwxyz",
    nu: "0123456789",
    sy: "!@#$%^&*()-_=+[]{};:,.?/"
  };

  var defLen = parseInt(d.len,10) || 16;

  $('len').value = defLen;
  $('lenVal').textContent = defLen;

  if(d.fixed === '1'){
    $('lenWrap').style.display = 'none';
  }

  ['up','lo','nu','sy','am'].forEach(function(k){
    if(d[k] === '0') $(k).checked = false;
    if(d[k] === '1') $(k).checked = true;
  });

  function rnd(n){
    if(!window.crypto || !window.crypto.getRandomValues){
      throw new Error('Secure random generation is not supported by this browser.');
    }

    var max = Math.floor(4294967296/n)*n;
    var a = new Uint32Array(1);

    do {
      window.crypto.getRandomValues(a);
    } while(a[0] >= max);

    return a[0] % n;
  }

  function generate(){
    try {
      var len = parseInt($('len').value,10);
      var keys = [];
      var pool = '';

      var amb = $('am').checked;
      var re = /[O0lI1|]/g;

      ['up','lo','nu','sy'].forEach(function(k){
        if($(k).checked){
          var s = amb ? sets[k].replace(re,'') : sets[k];

          if(s){
            keys.push(s);
            pool += s;
          }
        }
      });

      if(!keys.length){
        $('msg').textContent = 'Select at least one character type.';
        $('pw').value = '';
        $('strength').textContent = 'Strength: --';
        $('bar').style.width = '0%';
        return;
      }

      if(len < 1 || len > 64){
        $('msg').textContent = 'Choose a password length between 1 and 64.';
        return;
      }

      if(len < keys.length){
        $('msg').textContent = 'Password length is too short for the selected character types.';
        return;
      }

      $('msg').textContent = '';

      var out = [];

      // Include at least one character from each selected type.
      keys.forEach(function(s){
        out.push(s[rnd(s.length)]);
      });

      // Fill the remaining positions.
      while(out.length < len){
        out.push(pool[rnd(pool.length)]);
      }

      // Securely shuffle the characters.
      for(var i = out.length - 1; i > 0; i--){
        var j = rnd(i + 1);
        var t = out[i];

        out[i] = out[j];
        out[j] = t;
      }

      var pw = out.join('');

      $('pw').value = pw;

      rate(pw.length, pool.length);

    } catch(e) {
      $('msg').textContent = 'Unable to generate a secure password. Please use a supported HTTPS browser.';
      $('pw').value = '';
      $('strength').textContent = 'Strength: --';
      $('bar').style.width = '0%';
    }
  }

  function rate(len,poolSize){
    var bits = len * Math.log2(poolSize);

    var bar = $('bar');
    var label;
    var color;
    var w;

    if(bits < 40){
      label = 'Weak';
      color = '#c0392b';
      w = 25;
    }
    else if(bits < 60){
      label = 'Fair';
      color = '#d98a1a';
      w = 50;
    }
    else if(bits < 80){
      label = 'Good';
      color = '#7aa62b';
      w = 75;
    }
    else {
      label = 'Strong';
      color = '#00643C';
      w = 100;
    }

    bar.style.width = w + '%';
    bar.style.background = color;

    $('strength').textContent =
      'Strength: ' + label +
      ' (about ' + Math.round(bits) + ' bits)';
  }

  function copy(){
    var v = $('pw').value;

    if(!v) return;

    var done = function(){
      $('copy').textContent = 'Copied';

      setTimeout(function(){
        $('copy').textContent = 'Copy';
      },1500);
    };

    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(v)
        .then(done)
        .catch(function(){
          fallback(v,done);
        });
    }
    else {
      fallback(v,done);
    }
  }

  function fallback(v,done){
    var input = $('pw');

    input.focus();
    input.select();
    input.setSelectionRange(0,v.length);

    try {
      var success = document.execCommand('copy');

      if(success){
        done();
      }
      else {
        $('msg').textContent = 'Copy failed. Please select and copy manually.';
      }
    }
    catch(e){
      $('msg').textContent = 'Copy failed. Please copy manually.';
    }
  }

  $('len').oninput = function(){
    $('lenVal').textContent = this.value;
    generate();
  };

  ['up','lo','nu','sy','am'].forEach(function(k){
    $(k).onchange = generate;
  });

  $('gen').onclick = generate;
  $('copy').onclick = copy;

  // Generate a password when the page loads.
  generate();

})();
