(function () {
    // 每页题目数
    var PER_PAGE = 5;

    function initMBTIPage() {
        var questionContainer = document.getElementById('mbtiquestion');
        if (!questionContainer) {
            return;
        }

        // 用「题号索引 -> 选项字母」保存答案，便于任意回退与修改。
        var answers = {};
        var currentPage = 0;
        var questionList = [];
        var totalPages = 0;

        function answeredCount() {
            return Object.keys(answers).length;
        }

        function pageItems(pageIndex) {
            var start = pageIndex * PER_PAGE;
            return questionList.slice(start, start + PER_PAGE);
        }

        function pageStart(pageIndex) {
            return pageIndex * PER_PAGE;
        }

        function isPageComplete(pageIndex) {
            var start = pageStart(pageIndex);
            var items = pageItems(pageIndex);
            for (var i = 0; i < items.length; i++) {
                if (!answers[start + i]) {
                    return false;
                }
            }
            return true;
        }

        function render() {
            var start = pageStart(currentPage);
            var items = pageItems(currentPage);
            var html = '';

            // 顶部进度（展示题号区间，进度条按"已答/总题数"推进）
            var percent = Math.round((answeredCount() / questionList.length) * 100);
            var rangeFrom = start + 1;
            var rangeTo = start + items.length;
            html += '<div class="pg-head">';
            html += '<div class="pg-meta">';
            html += '<span class="pg-range">第 ' + rangeFrom + '–' + rangeTo + ' 题<em> / 共 ' + questionList.length + ' 题</em></span>';
            html += '<span class="pg-count">已答 ' + answeredCount() + ' / ' + questionList.length + '</span>';
            html += '</div>';
            html += '<div class="pg-bar"><i style="width:' + percent + '%"></i></div>';
            html += '</div>';

            // 本页题目
            html += '<div class="pg-list">';
            for (var i = 0; i < items.length; i++) {
                var index = start + i;
                var item = items[i];
                var picked = answers[index];
                var num = index + 1;

                html += '<div class="pg-q" data-index="' + index + '">';
                html += '<div class="pg-q-title"><span class="pg-num">' + num + '</span>' + item.question + '</div>';
                html += '<div class="pg-opts">';

                var opts = [
                    { key: 'a', value: item.choice_a.value, text: item.choice_a.text },
                    { key: 'b', value: item.choice_b.value, text: item.choice_b.text }
                ];

                for (var k = 0; k < opts.length; k++) {
                    var o = opts[k];
                    var id = 'q' + index + '-' + o.key;
                    var checked = picked === o.value ? ' checked' : '';
                    var selClass = picked === o.value ? ' pg-opt--on' : '';
                    html += '<label class="pg-opt' + selClass + '" for="' + id + '">';
                    html += '<input type="radio" id="' + id + '" name="q' + index + '" value="' + o.value + '"' + checked + '>';
                    html += '<span class="pg-dot"></span>';
                    html += '<span class="pg-text">' + o.text + '</span>';
                    html += '</label>';
                }

                html += '</div></div>';
            }
            html += '</div>';

            // 底部导航（固定条；未答完时提示条也进这条固定栏，避免页面留白）
            var isLast = currentPage === totalPages - 1;
            var canNext = isPageComplete(currentPage);

            html += '<div class="pg-nav">';
            if (!canNext) {
                html += '<div class="pg-hint">本页还有题目未作答，答完才能继续（可随时返回上一页修改）</div>';
            }
            html += '<button type="button" class="pg-btn" id="pg-prev"' + (currentPage === 0 ? ' disabled' : '') + '>上一页</button>';
            html += '<button type="button" class="pg-btn pg-btn--main" id="pg-next"' + (canNext ? '' : ' disabled') + '>' + (isLast ? '查看结果' : '下一页') + '</button>';
            html += '</div>';

            questionContainer.innerHTML = html;

            // 选项变化：只更新答案，不销毁 DOM，所以随时能改。
            questionContainer.querySelectorAll('input[type=radio]').forEach(function (input) {
                input.addEventListener('change', function () {
                    var qIndex = parseInt(this.name.slice(1), 10);
                    answers[qIndex] = this.value;

                    // 同组高亮切换
                    var group = this.closest('.pg-q');
                    if (group) {
                        group.querySelectorAll('.pg-opt').forEach(function (lab) {
                            lab.classList.remove('pg-opt--on');
                        });
                        var lab = this.closest('.pg-opt');
                        if (lab) {
                            lab.classList.add('pg-opt--on');
                        }
                    }

                    // 更新进度与按钮状态（不重绘整页，避免跳动）
                    var percent = Math.round((answeredCount() / questionList.length) * 100);
                    var bar = questionContainer.querySelector('.pg-bar > i');
                    if (bar) { bar.style.width = percent + '%'; }
                    var meta = questionContainer.querySelector('.pg-count');
                    if (meta) { meta.textContent = '已答 ' + answeredCount() + ' / ' + questionList.length; }

                    var nextBtn = document.getElementById('pg-next');
                    if (nextBtn) { nextBtn.disabled = !isPageComplete(currentPage); }

                    var hint = questionContainer.querySelector('.pg-hint');
                    if (hint && isPageComplete(currentPage)) { hint.remove(); }
                });
            });

            var prevBtn = document.getElementById('pg-prev');
            if (prevBtn) {
                prevBtn.onclick = function () {
                    if (currentPage > 0) {
                        currentPage--;
                        render();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                };
            }

            var nextBtn = document.getElementById('pg-next');
            if (nextBtn) {
                nextBtn.onclick = function () {
                    if (!isPageComplete(currentPage)) { return; }
                    if (currentPage < totalPages - 1) {
                        currentPage++;
                        render();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                        submit();
                    }
                };
            }
        }

        function submit() {
            // 按题号顺序拼出答案序列，交给原有计分函数。
            var ordered = [];
            for (var i = 0; i < questionList.length; i++) {
                if (!answers[i]) {
                    alert('还有题目未作答，请返回补全。');
                    return;
                }
                ordered.push(answers[i]);
            }

            try {
                var page = window.MBTIScoring.calculatePersonalityType(ordered);
                window.location.href = './personality-detail.html?type=' + page;
            } catch (error) {
                alert('评分失败，请刷新页面后重试。');
            }
        }

        // 题库来自静态 JSON
        fetch('./data/questions.json')
            .then(function (response) {
                if (!response.ok) { throw new Error('Failed to load questions'); }
                return response.json();
            })
            .then(function (list) {
                questionList = list;
                totalPages = Math.ceil(questionList.length / PER_PAGE);
                render();
            })
            .catch(function () {
                questionContainer.innerHTML = '<p style="padding:24px">题库加载失败，请刷新页面重试。</p>';
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMBTIPage);
    } else {
        initMBTIPage();
    }
})();